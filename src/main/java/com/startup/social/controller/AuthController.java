package com.startup.social.controller;

import com.startup.social.dto.AuthLoginRequestDTO;
import com.startup.social.dto.AuthRegisterRequestDTO;
import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.User;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.CompanyRepository;
import com.startup.social.repository.UserRepository;
import com.startup.social.security.ClientIpResolver;
import com.startup.social.security.JwtUtil;
import com.startup.social.security.LoginRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final CompanyMembershipRepository companyMembershipRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final LoginRateLimiter loginRateLimiter;
    private final ClientIpResolver clientIpResolver;

    public AuthController(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JwtUtil jwtUtil,
                          CompanyRepository companyRepository,
                          CompanyMembershipRepository companyMembershipRepository,
                          LoginRateLimiter loginRateLimiter,
                          ClientIpResolver clientIpResolver) {
        this.companyRepository = companyRepository;
        this.companyMembershipRepository = companyMembershipRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.loginRateLimiter = loginRateLimiter;
        this.clientIpResolver = clientIpResolver;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody @Valid AuthRegisterRequestDTO request) {
        String email = normalizeEmail(request.getEmail());
        if (userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body("Email already in use");
        }
        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setPhone(request.getPhone().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("USER");
        user.setActiveContext(ContextType.INDIVIDUAL);
        User savedUser = userRepository.save(user);

        companyRepository.findByCode("ARKASHOLLANDBV").ifPresent(company -> {
            if (companyMembershipRepository.findFirstByUserIdAndActiveTrue(savedUser.getId()).isEmpty()) {
                CompanyMembership membership = new CompanyMembership();
                membership.setUser(savedUser);
                membership.setCompany(company);
                membership.setDepartment("Genel");
                membership.setEmployeeTitle("Calisan");
                membership.setActive(true);
                companyMembershipRepository.save(membership);
            }
        });

        return ResponseEntity.ok("User registered successfully");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody @Valid AuthLoginRequestDTO request,
                                   HttpServletRequest httpRequest) {
        String email = normalizeEmail(request.getEmail());
        String ipKey = "ip:" + clientIpResolver.resolve(httpRequest);
        String emailKey = "email:" + email;

        // Kaba-kuvvet korumasi: IP basina VE hesap basina ayri sayac. Biri IP degistirse
        // bile ayni hesaba sinirsiz deneme yapamaz.
        if (loginRateLimiter.isBlocked(ipKey) || loginRateLimiter.isBlocked(emailKey)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", "Cok fazla basarisiz deneme. Lutfen biraz sonra tekrar deneyin."));
        }

        Optional<User> userOpt = userRepository.findByEmail(email);

        // Kullanici yok VEYA sifre yanlis ayni yanit: e-postanin kayitli olup olmadigini sizdirmayiz.
        if (userOpt.isEmpty() || !passwordEncoder.matches(request.getPassword(), userOpt.get().getPassword())) {
            loginRateLimiter.recordFailure(ipKey);
            loginRateLimiter.recordFailure(emailKey);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "E-posta veya sifre hatali."));
        }

        loginRateLimiter.reset(ipKey);
        loginRateLimiter.reset(emailKey);
        String token = jwtUtil.generateToken(userOpt.get().getEmail());
        return ResponseEntity.ok(Map.of("token", token));
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}

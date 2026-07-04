package com.startup.social.controller;

import com.startup.social.dto.AuthLoginRequestDTO;
import com.startup.social.dto.AuthRegisterRequestDTO;
import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.User;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.CompanyRepository;
import com.startup.social.repository.UserRepository;
import com.startup.social.security.JwtUtil;
import com.startup.social.security.LoginRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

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

    public AuthController(UserRepository userRepository,
                          CompanyRepository companyRepository,
                          CompanyMembershipRepository companyMembershipRepository,
                          PasswordEncoder passwordEncoder,
                          JwtUtil jwtUtil,
                          LoginRateLimiter loginRateLimiter) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.companyMembershipRepository = companyMembershipRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.loginRateLimiter = loginRateLimiter;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthRegisterRequestDTO request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            return ResponseEntity.badRequest().body("Email already in use");
        }
        User user = new User();
        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        user.setEmail(request.getEmail());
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
    public ResponseEntity<?> login(@RequestBody AuthLoginRequestDTO request,
                                   HttpServletRequest httpRequest) {
        String clientKey = clientIp(httpRequest);

        // Kaba-kuvvet korumasi: cok fazla basarisiz denemeden sonra bu IP gecici bloklu.
        if (loginRateLimiter.isBlocked(clientKey)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", "Cok fazla basarisiz deneme. Lutfen biraz sonra tekrar deneyin."));
        }

        String email = request.getEmail();
        String password = request.getPassword();
        Optional<User> userOpt = userRepository.findByEmail(email);

        // Kullanici yok VEYA sifre yanlis ayni yanit: e-postanin kayitli olup olmadigini sizdirmayiz.
        if (userOpt.isEmpty() || !passwordEncoder.matches(password, userOpt.get().getPassword())) {
            loginRateLimiter.recordFailure(clientKey);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "E-posta veya sifre hatali."));
        }

        loginRateLimiter.reset(clientKey);
        String token = jwtUtil.generateToken(email);
        return ResponseEntity.ok(Map.of("token", token));
    }

    /** Ters proxy (Caddy/Nginx) arkasindaysak gercek istemci IP'si X-Forwarded-For'da olur. */
    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}

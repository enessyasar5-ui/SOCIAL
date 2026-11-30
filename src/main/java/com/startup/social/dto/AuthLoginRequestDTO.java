package com.startup.social.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AuthLoginRequestDTO {
    @NotBlank(message = "E-posta zorunludur")
    @Size(max = 254)
    private String email;
    @NotBlank(message = "Sifre zorunludur")
    @Size(max = 128)
    private String password;
}

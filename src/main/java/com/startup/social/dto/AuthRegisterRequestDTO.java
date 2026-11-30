package com.startup.social.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AuthRegisterRequestDTO {
    @NotBlank(message = "Ad soyad zorunludur")
    @Size(max = 100, message = "Ad soyad en fazla 100 karakter olabilir")
    private String fullName;
    @NotBlank(message = "Telefon zorunludur")
    @Pattern(regexp = "^[+0-9 ()-]{7,20}$", message = "Telefon numarasi gecersiz")
    private String phone;
    @NotBlank(message = "E-posta zorunludur")
    @Email(message = "E-posta gecersiz")
    @Size(max = 254, message = "E-posta cok uzun")
    private String email;
    @NotBlank(message = "Sifre zorunludur")
    @Size(min = 8, max = 128, message = "Sifre 8-128 karakter olmalidir")
    private String password;

    /** İsteğe bağlı davet kodu (özellik: referral). */
    @jakarta.validation.constraints.Size(max = 12)
    private String inviteCode;

    /** Kullanım koşulları + aydınlatma metni okundu/kabul edildi (zorunlu; özellik: privacy). */
    private Boolean acceptTerms;

    /** Canlı konum işlenmesine açık rıza (isteğe bağlı; ulaşım için gerekli). */
    private Boolean acceptLocation;
}

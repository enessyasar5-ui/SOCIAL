package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AuthRegisterRequestDTO {
    private String fullName;
    private String phone;
    private String email;
    private String password;
}

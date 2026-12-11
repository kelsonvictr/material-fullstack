package com.gestorpro.api.controller;

import com.gestorpro.api.dto.LoginRequestDTO;
import com.gestorpro.api.dto.LoginResponseDTO;
import com.gestorpro.api.dto.RegistroRequestDTO;
import com.gestorpro.api.dto.UsuarioResponseDTO;
import com.gestorpro.api.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/registrar")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponseDTO registrar(@RequestBody @Valid RegistroRequestDTO dto) {
        return authService.registrar(dto);
    }

    @PostMapping("/login")
    @ResponseStatus(HttpStatus.OK)
    public LoginResponseDTO login(@RequestBody @Valid LoginRequestDTO dto) {
        return authService.login(dto);
    }

    @GetMapping("/eu")
    @ResponseStatus(HttpStatus.OK)
    public UsuarioResponseDTO eu(Authentication authentication) {
        return authService.buscarPorEmail(authentication.getName());
    }
}

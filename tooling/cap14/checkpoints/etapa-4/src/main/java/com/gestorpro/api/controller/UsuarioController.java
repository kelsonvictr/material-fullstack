package com.gestorpro.api.controller;

import com.gestorpro.api.dto.RoleRequestDTO;
import com.gestorpro.api.dto.UsuarioResponseDTO;
import com.gestorpro.api.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    public List<UsuarioResponseDTO> listar() {
        return usuarioService.listar();
    }

    @PutMapping("/{id}/role")
    @ResponseStatus(HttpStatus.OK)
    public UsuarioResponseDTO trocarRole(@PathVariable Long id, @RequestBody @Valid RoleRequestDTO dto) {
        return usuarioService.trocarRole(id, dto);
    }
}

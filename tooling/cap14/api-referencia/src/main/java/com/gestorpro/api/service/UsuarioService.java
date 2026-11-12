package com.gestorpro.api.service;

import com.gestorpro.api.dto.RoleRequestDTO;
import com.gestorpro.api.dto.UsuarioResponseDTO;
import com.gestorpro.api.model.Role;
import com.gestorpro.api.model.Usuario;
import com.gestorpro.api.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;

    public List<UsuarioResponseDTO> listar() {
        List<Usuario> usuarios = usuarioRepository.findAll();
        return usuarios.stream()
                .map(usuario -> paraResposta(usuario))
                .toList();
    }

    public UsuarioResponseDTO trocarRole(Long id, RoleRequestDTO dto) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Usuário não encontrado"));

        boolean deixaDeSerAdmin = usuario.getRole() == Role.ADMIN && dto.role() != Role.ADMIN;

        if (deixaDeSerAdmin && usuarioRepository.countByRole(Role.ADMIN) == 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "O sistema precisa de pelo menos um ADMIN");
        }

        usuario.setRole(dto.role());

        Usuario salvo = usuarioRepository.save(usuario);
        return paraResposta(salvo);
    }

    private UsuarioResponseDTO paraResposta(Usuario usuario) {
        return new UsuarioResponseDTO(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getRole()
        );
    }
}

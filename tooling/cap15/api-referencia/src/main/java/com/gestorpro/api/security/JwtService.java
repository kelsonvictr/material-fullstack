package com.gestorpro.api.security;

import com.gestorpro.api.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey chave;
    private final long expiracaoMs;

    public JwtService(@Value("${app.jwt.secret}") String segredo,
                      @Value("${app.jwt.expiration-ms}") long expiracaoMs) {
        // O segredo não está em Base64: a chave é o texto em bytes UTF-8.
        this.chave = Keys.hmacShaKeyFor(segredo.getBytes(StandardCharsets.UTF_8));
        this.expiracaoMs = expiracaoMs;
    }

    public String gerarToken(Usuario usuario) {
        Date agora = new Date();
        Date expiracao = new Date(agora.getTime() + expiracaoMs);

        return Jwts.builder()
                .subject(usuario.getEmail())
                .claim("role", usuario.getRole().name())
                .issuedAt(agora)
                .expiration(expiracao)
                .signWith(chave, Jwts.SIG.HS256)
                .compact();
    }

    // Token adulterado, malformado ou expirado é inválido.
    public boolean tokenValido(String token) {
        try {
            Claims dados = lerDados(token);
            return dados.getSubject() != null && dados.get("role", String.class) != null;
        } catch (JwtException | IllegalArgumentException erro) {
            return false;
        }
    }

    public String lerEmail(String token) {
        return lerDados(token).getSubject();
    }

    public String lerRole(String token) {
        return lerDados(token).get("role", String.class);
    }

    private Claims lerDados(String token) {
        return Jwts.parser()
                .verifyWith(chave)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}

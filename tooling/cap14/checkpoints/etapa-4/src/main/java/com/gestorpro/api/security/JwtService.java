package com.gestorpro.api.security;

import com.gestorpro.api.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${app.jwt.secret}")
    private String segredo;

    @Value("${app.jwt.expiration-ms}")
    private long expiracaoMs;

    public String gerarToken(Usuario usuario) {
        Date agora = new Date();
        Date expiracao = new Date(agora.getTime() + expiracaoMs);

        return Jwts.builder()
                .subject(usuario.getEmail())
                .claim("role", usuario.getRole().name())
                .issuedAt(agora)
                .expiration(expiracao)
                .signWith(chave(), Jwts.SIG.HS256)
                .compact();
    }

    public boolean tokenValido(String token) {
        try {
            lerDados(token);
            return true;
        } catch (JwtException | IllegalArgumentException erro) {
            // adulterado, malformado, expirado ou vazio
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
        // confere a assinatura e a validade; se algo estiver errado, lança JwtException
        return Jwts.parser()
                .verifyWith(chave())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private SecretKey chave() {
        byte[] bytesDoSegredo = segredo.getBytes(StandardCharsets.UTF_8);
        return new SecretKeySpec(bytesDoSegredo, "HmacSHA256");
    }
}

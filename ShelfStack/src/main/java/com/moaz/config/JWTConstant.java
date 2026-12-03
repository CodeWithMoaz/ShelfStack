package com.moaz.config;

import io.jsonwebtoken.security.Keys;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

public class JWTConstant {

	public static final String JWT_HEADER = "Authorization";

	public static SecretKey createSigningKey(String secret) {
		if (secret == null) {
			throw new IllegalStateException("JWT_SECRET must contain at least 32 bytes.");
		}
		byte[] secretBytes = secret.getBytes(StandardCharsets.UTF_8);
		if (secretBytes.length < 32) {
			throw new IllegalStateException("JWT_SECRET must contain at least 32 bytes.");
		}
		return Keys.hmacShaKeyFor(secretBytes);
	}
}

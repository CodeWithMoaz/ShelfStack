package com.moaz.config;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.moaz.model.User;
import com.moaz.repo.UserRepo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.util.List;
import java.util.Set;

@Component
public class JwtValidator extends OncePerRequestFilter {

	private static final Set<String> PUBLIC_AUTH_PATHS = Set.of(
					"/auth/login",
					"/auth/signup",
					"/auth/forgot-password",
					"/auth/reset-password");

	private final UserRepo userRepo;
	private final SecretKey jwtSigningKey;

	public JwtValidator(
					UserRepo userRepo,
					@Value("${jwt.secret}") String secret) {
		this.userRepo = userRepo;
		this.jwtSigningKey = JWTConstant.createSigningKey(secret);
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request,
	                                HttpServletResponse response,
	                                FilterChain filterChain)
					throws ServletException, IOException {

		if (PUBLIC_AUTH_PATHS.contains(request.getServletPath())) {
			filterChain.doFilter(request, response);
			return;
		}

		String authorization = request.getHeader(JWTConstant.JWT_HEADER);
		if (authorization == null || authorization.isBlank()) {
			filterChain.doFilter(request, response);
			return;
		}
		if (!authorization.regionMatches(true, 0, "Bearer ", 0, 7)
						|| authorization.length() <= 7) {
			response.sendError(
							HttpServletResponse.SC_UNAUTHORIZED,
							"Invalid JWT Token!");
			return;
		}

		String jwt = authorization.substring(7).trim();
		Claims claims;
		try {
			claims = Jwts.parser().verifyWith(jwtSigningKey).build()
							.parseSignedClaims(jwt).getPayload();
		} catch (JwtException | IllegalArgumentException exception) {
			response.sendError(
							HttpServletResponse.SC_UNAUTHORIZED,
							"Invalid JWT Token!");
			return;
		}

		String email = claims.get("email", String.class);
		if (email == null || email.isBlank()) {
			response.sendError(
							HttpServletResponse.SC_UNAUTHORIZED,
							"Invalid JWT Token!");
			return;
		}

		User user = userRepo.findByEmail(email);
		if (user == null || user.isBlocked()) {
			response.sendError(
							HttpServletResponse.SC_FORBIDDEN,
							"This account is blocked or no longer exists.");
			return;
		}
		String authorities = String.valueOf(claims.get("authorities"));
		List<GrantedAuthority> authorityList = AuthorityUtils
						.commaSeparatedStringToAuthorityList(authorities);

		Authentication auth = new UsernamePasswordAuthenticationToken(
						email, null, authorityList);
		SecurityContextHolder.getContext().setAuthentication(auth);
		filterChain.doFilter(request, response);
	}
}

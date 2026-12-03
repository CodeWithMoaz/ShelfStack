package com.moaz.config;

import com.moaz.repo.UserRepo;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class JwtValidatorTest {

	private static final String JWT_SECRET = "test-signing-secret-with-at-least-32-bytes";
	private final UserRepo userRepo = mock(UserRepo.class);
	private final JwtValidator jwtValidator = new JwtValidator(userRepo, JWT_SECRET);

	@AfterEach
	void clearSecurityContext() {
		SecurityContextHolder.clearContext();
	}

	@Test
	void rejectsMalformedBearerToken() throws Exception {
		MockHttpServletRequest request = request("/api/books");
		request.addHeader(JWTConstant.JWT_HEADER, "Bearer not-a-token");
		MockHttpServletResponse response = new MockHttpServletResponse();
		FilterChain filterChain = mock(FilterChain.class);

		jwtValidator.doFilter(request, response, filterChain);

		assertEquals(401, response.getStatus());
		verifyNoInteractions(userRepo, filterChain);
	}

	@Test
	void allowsLoginWhenRequestContainsStaleBearerToken() throws Exception {
		MockHttpServletRequest request = request("/auth/login");
		request.addHeader(JWTConstant.JWT_HEADER, "Bearer not-a-token");
		MockHttpServletResponse response = new MockHttpServletResponse();
		FilterChain filterChain = mock(FilterChain.class);

		jwtValidator.doFilter(request, response, filterChain);

		verify(filterChain).doFilter(request, response);
		verifyNoInteractions(userRepo);
	}

	@Test
	void letsUserLookupFailuresPropagate() throws Exception {
		String email = "reader@example.com";
		String token = new JWTProvider(JWT_SECRET).generateToken(
						new UsernamePasswordAuthenticationToken(
										email,
										null,
										List.of(new SimpleGrantedAuthority("ROLE_USER"))));
		MockHttpServletRequest request = request("/api/books");
		request.addHeader(JWTConstant.JWT_HEADER, "Bearer " + token);
		MockHttpServletResponse response = new MockHttpServletResponse();
		FilterChain filterChain = mock(FilterChain.class);
		when(userRepo.findByEmail(email))
						.thenThrow(new IllegalStateException("Database unavailable"));

		IllegalStateException exception = assertThrows(
						IllegalStateException.class,
						() -> jwtValidator.doFilter(request, response, filterChain));

		assertEquals("Database unavailable", exception.getMessage());
		verifyNoInteractions(filterChain);
	}

	private MockHttpServletRequest request(String path) {
		MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
		request.setServletPath(path);
		return request;
	}
}

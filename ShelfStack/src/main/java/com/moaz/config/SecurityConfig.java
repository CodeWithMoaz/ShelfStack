package com.moaz.config;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.http.HttpMethod;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import java.util.Arrays;
import java.util.Collections;

@Configuration
public class SecurityConfig {

	@Bean
	public SecurityFilterChain securityFilterChain(
					HttpSecurity http,
					CorsConfigurationSource corsConfigurationSource,
					JwtValidator jwtValidator) throws Exception {

		return http
						.sessionManagement(management -> management.sessionCreationPolicy(
										SessionCreationPolicy.STATELESS
						))
						.authorizeHttpRequests(Authorize -> Authorize
										.requestMatchers("/api/subscription-plans/admin/**").hasRole("ADMIN")
										.requestMatchers("/api/admin/**").hasRole("ADMIN")
										.requestMatchers("/api/fines/admin/**").hasRole("ADMIN")
										.requestMatchers("/api/book-loans/admin/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/book-loans/checkout", "/api/book-loans/checkout/user/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/book-loans/search").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/book-loans/checkin").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/book-loans/renew").hasRole("ADMIN")
										.requestMatchers("/api/reservations/admin/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/reservations/*/fulfill").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/reservations/*/pickup").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/reservations/user/**").hasRole("ADMIN")
										.requestMatchers("/api/subscriptions/admin", "/api/subscriptions/admin/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/subscriptions/activate").hasRole("ADMIN")
										.requestMatchers(HttpMethod.GET, "/api/users/list").hasRole("ADMIN")
										.requestMatchers(HttpMethod.DELETE, "/api/users/*").hasRole("ADMIN")
										.requestMatchers(HttpMethod.PATCH, "/api/users/*/block").hasRole("ADMIN")
										.requestMatchers(HttpMethod.POST, "/api/genres/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.PUT, "/api/genres/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.DELETE, "/api/genres/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.GET, "/api/books/**", "/api/genres/**").permitAll()
										.requestMatchers(HttpMethod.POST, "/api/books/bulk").hasRole("ADMIN")
										.requestMatchers(HttpMethod.PUT, "/api/books/**").hasRole("ADMIN")
										.requestMatchers(HttpMethod.DELETE, "/api/books/**").hasRole("ADMIN")
										.requestMatchers("/api/**").authenticated()
										.anyRequest().permitAll()
						)
						.addFilterBefore(jwtValidator, BasicAuthenticationFilter.class)
						.csrf(AbstractHttpConfigurer::disable)
						.cors(cors -> cors.configurationSource(corsConfigurationSource()))
						.build();
	}

	private CorsConfigurationSource corsConfigurationSource() {

		return new CorsConfigurationSource() {

			@Override
			public CorsConfiguration getCorsConfiguration(HttpServletRequest request) {
				CorsConfiguration cfg = new CorsConfiguration();
				cfg.setAllowCredentials(true);
				cfg.setAllowedOrigins(
								Arrays.asList(
												"http://localhost:5173",
												"https://mylibrary-test.com"
								)
				);

				cfg.setAllowedMethods(Collections.singletonList("*"));
				cfg.setAllowedHeaders(Collections.singletonList("*"));
				cfg.setExposedHeaders(Collections.singletonList("Authorization"));
				cfg.setMaxAge(360L);
				return cfg;
			}
		};
	}

	@Bean
	public PasswordEncoder passwordEncoder() {

		return new BCryptPasswordEncoder();
	}
}

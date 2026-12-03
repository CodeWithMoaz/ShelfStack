package com.moaz.ShelfStack;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "jwt.secret=test-signing-secret-with-at-least-32-bytes")
class ShelfStackApplicationTests {

	@Test
	void contextLoads() {
	}

}

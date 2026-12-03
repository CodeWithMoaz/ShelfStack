package com.moaz.service;

import com.moaz.exception.BookException;
import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ProfileImageValidatorTest {

	private final ProfileImageValidator validator = new ProfileImageValidator();

	@Test
	void acceptsPngBookCoverData() throws BookException {
		byte[] pngSignature = {
						(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
		};
		String dataUrl = "data:image/png;base64,"
						+ Base64.getEncoder().encodeToString(pngSignature);

		assertEquals(dataUrl, validator.validateBookCover(dataUrl));
	}

	@Test
	void rejectsMalformedBookCoverData() {
		assertThrows(
						BookException.class,
						() -> validator.validateBookCover(
										"data:image/png;base64,not-valid"));
	}
}

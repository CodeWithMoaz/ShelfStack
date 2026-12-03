package com.moaz.service;

import com.moaz.exception.BookException;
import com.moaz.exception.UserException;
import org.springframework.stereotype.Component;

import java.util.Base64;

@Component
public class ProfileImageValidator {

	private static final int MAX_IMAGE_BYTES = 2 * 1024 * 1024;
	private static final int MAX_DATA_URL_LENGTH = 2_800_000;

	public String validate(String dataUrl) throws UserException {
		try {
			return validateImageData(dataUrl, "Profile image");
		} catch (IllegalArgumentException exception) {
			throw new UserException(exception.getMessage());
		}
	}

	public String validateBookCover(String dataUrl) throws BookException {
		try {
			return validateImageData(dataUrl, "Book cover");
		} catch (IllegalArgumentException exception) {
			throw new BookException(exception.getMessage());
		}
	}

	private String validateImageData(String dataUrl, String label) {
		if (dataUrl == null || dataUrl.isBlank()) {
			return null;
		}
		if (dataUrl.length() > MAX_DATA_URL_LENGTH) {
			throw new IllegalArgumentException(label + " must be 2 MB or smaller.");
		}

		boolean png = dataUrl.startsWith("data:image/png;base64,");
		boolean jpeg = dataUrl.startsWith("data:image/jpeg;base64,");
		int separator = dataUrl.indexOf(',');
		if ((!png && !jpeg) || separator < 0) {
			throw new IllegalArgumentException(label + " must be a PNG or JPEG file.");
		}

		byte[] image;
		try {
			image = Base64.getDecoder().decode(dataUrl.substring(separator + 1));
		} catch (IllegalArgumentException exception) {
			throw new IllegalArgumentException(label + " data is invalid.");
		}

		if (image.length == 0 || image.length > MAX_IMAGE_BYTES) {
			throw new IllegalArgumentException(label + " must be 2 MB or smaller.");
		}

		boolean validPng = image.length >= 8
						&& (image[0] & 0xFF) == 0x89
						&& image[1] == 0x50
						&& image[2] == 0x4E
						&& image[3] == 0x47
						&& image[4] == 0x0D
						&& image[5] == 0x0A
						&& image[6] == 0x1A
						&& image[7] == 0x0A;
		boolean validJpeg = image.length >= 3
						&& (image[0] & 0xFF) == 0xFF
						&& (image[1] & 0xFF) == 0xD8
						&& (image[2] & 0xFF) == 0xFF;

		if ((png && !validPng) || (jpeg && !validJpeg)) {
			throw new IllegalArgumentException(
							label + " data is not a valid PNG or JPEG.");
		}
		return dataUrl;
	}
}

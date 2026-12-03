package com.moaz.service.impl;

import com.moaz.exception.GenreException;
import com.moaz.mapper.GenreMapper;
import com.moaz.model.Genre;
import com.moaz.payload.dto.GenreDTO;
import com.moaz.repo.GenreRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class GenreServiceImplTest {

	private GenreRepo genreRepo;
	private GenreMapper genreMapper;
	private GenreServiceImpl genreService;

	@BeforeEach
	void setUp() {
		genreRepo = mock(GenreRepo.class);
		genreMapper = mock(GenreMapper.class);
		genreService = new GenreServiceImpl(genreRepo, genreMapper);
	}

	@Test
	void createGenreRejectsExistingNameRegardlessOfCaseAndSpacing() {
		Genre existing = new Genre();
		existing.setId(1L);
		existing.setName("Science Fiction");
		existing.setCode("SCIENCE_FICTION");
		when(genreRepo.findAll()).thenReturn(List.of(existing));

		GenreDTO requested = GenreDTO.builder()
						.name(" science   fiction ")
						.code("SCIENCE_FICTION_2")
						.build();

		assertThrows(GenreException.class, () -> genreService.createGenre(requested));
		verify(genreRepo, never()).save(any(Genre.class));
	}

	@Test
	void getAllGenresShowsOneEntryPerNameAndPrefersTopLevelGenre() {
		Genre root = new Genre();
		root.setId(1L);
		root.setName("Fiction");
		Genre child = new Genre();
		child.setId(2L);
		child.setName("Fiction");
		child.setParentGenre(root);
		Genre mystery = new Genre();
		mystery.setId(3L);
		mystery.setName("Mystery");

		GenreDTO rootDTO = GenreDTO.builder().id(1L).name("Fiction").build();
		GenreDTO mysteryDTO = GenreDTO.builder().id(3L).name("Mystery").build();
		when(genreRepo.findByActiveTrueOrderByDisplayOrderAsc())
						.thenReturn(List.of(child, root, mystery));
		when(genreMapper.toDTO(root)).thenReturn(rootDTO);
		when(genreMapper.toDTO(mystery)).thenReturn(mysteryDTO);

		assertEquals(List.of(rootDTO, mysteryDTO), genreService.getAllGenres());
		verify(genreMapper, never()).toDTO(child);
	}
}

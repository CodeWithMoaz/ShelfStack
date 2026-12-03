package com.moaz.service.impl;

import com.moaz.exception.GenreException;
import com.moaz.mapper.GenreMapper;
import com.moaz.model.Genre;
import com.moaz.payload.dto.GenreDTO;
import com.moaz.repo.GenreRepo;
import com.moaz.service.GenreService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GenreServiceImpl implements GenreService {

	//!@Autowired
	private final GenreRepo genreRepo;
	private final GenreMapper genreMapper;

	//!public GenreServiceImpl(GenreRepo genreRepo) {this.genreRepo = genreRepo;}

	@Override
	//public Genre createGenre(Genre genre) {
	public GenreDTO createGenre(GenreDTO genreDTO) throws GenreException {
		validateUniqueGenre(genreDTO, null);
		Genre genre = genreMapper.toEntity(genreDTO);
		genre.setName(normalizeName(genreDTO.getName()));
		genre.setCode(normalizeCode(genreDTO.getCode()));
		genre.setDisplayOrder(genreDTO.getDisplayOrder() == null
						? 0
						: genreDTO.getDisplayOrder());
		Genre savedGenre = genreRepo.save(genre);
		return genreMapper.toDTO(savedGenre);
	}

	@Override
	public List<GenreDTO> getAllGenres() {
		List<Genre> activeGenres = genreRepo.findByActiveTrueOrderByDisplayOrderAsc();
		Map<String, Genre> uniqueGenres = new LinkedHashMap<>();
		activeGenres.stream()
						.filter(genre -> genre.getParentGenre() == null)
						.forEach(genre -> uniqueGenres.putIfAbsent(
										normalizeName(genre.getName()).toLowerCase(Locale.ROOT),
										genre));
		activeGenres.forEach(genre -> uniqueGenres.putIfAbsent(
						normalizeName(genre.getName()).toLowerCase(Locale.ROOT),
						genre));

		return uniqueGenres.values().stream()
						.map(genreMapper::toDTO)
						.collect(Collectors.toList());
	}

	@Override
	public GenreDTO getGenreById(Long genreId) throws GenreException {
		Genre genre = genreRepo.findById(genreId).orElseThrow(
						() -> new GenreException("Genre not Found!")
		);

		return genreMapper.toDTO(genre);
	}

	@Override
	public GenreDTO updateGenre(Long genreId, GenreDTO genreDTO) throws GenreException {

		Genre existingGenre = genreRepo.findById(genreId).orElseThrow(
						() -> new GenreException("Genre not found!")
		);

		validateUniqueGenre(genreDTO, genreId);
		genreMapper.updateEntityFromDTO(genreDTO, existingGenre);
		existingGenre.setName(normalizeName(genreDTO.getName()));
		existingGenre.setCode(normalizeCode(genreDTO.getCode()));
		Genre updatedGenre = genreRepo.save(existingGenre);

		return genreMapper.toDTO(updatedGenre);
	}

	private void validateUniqueGenre(GenreDTO genreDTO, Long excludedGenreId)
					throws GenreException {
		String name = normalizeName(genreDTO.getName());
		String code = normalizeCode(genreDTO.getCode());

		for (Genre existingGenre : genreRepo.findAll()) {
			if (excludedGenreId != null
							&& Objects.equals(existingGenre.getId(), excludedGenreId)) {
				continue;
			}
			if (normalizeName(existingGenre.getName()).equalsIgnoreCase(name)) {
				throw new GenreException("A genre with this name already exists.");
			}
			if (normalizeCode(existingGenre.getCode()).equalsIgnoreCase(code)) {
				throw new GenreException("A genre with this code already exists.");
			}
		}
	}

	private String normalizeName(String name) {
		return name == null ? "" : name.trim().replaceAll("\\s+", " ");
	}

	private String normalizeCode(String code) {
		return code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
	}

	@Override
	public void deleteGenre(Long genreId) throws GenreException {
		Genre existingGenre = genreRepo.findById(genreId).orElseThrow(
						() -> new GenreException("Genre not found!")
		);

		existingGenre.setActive(false);
		genreRepo.save(existingGenre);
	}

	@Override
	public void hardDeleteGenre(Long genreId) throws GenreException {
		Genre existingGenre = genreRepo.findById(genreId).orElseThrow(
						() -> new GenreException("Genre not found!")
		);

		genreRepo.delete(existingGenre);
	}

	@Override
	public List<GenreDTO> getAllActiveGenresWithSubGenres() {

		List<Genre> topLevelGenres =
						genreRepo.findByParentGenreIsNullAndActiveTrueOrderByDisplayOrderAsc();

		return genreMapper.toDTOList(topLevelGenres);
	}

	@Override
	public List<GenreDTO> getTopLevelGenres() {
		List<Genre> topLevelGenres =
						genreRepo.findByParentGenreIsNullAndActiveTrueOrderByDisplayOrderAsc();

		return genreMapper.toDTOList(topLevelGenres);
	}

	@Override
	public long getTotalActiveGenres() {
		return genreRepo.countByActiveTrue();
	}

	@Override
	public long getBookCountByGenre(Long genreId) {
		return 0;
	}
}

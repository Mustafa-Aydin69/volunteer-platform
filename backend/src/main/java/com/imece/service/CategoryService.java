package com.imece.service;

import com.imece.dto.CategoryRequest;
import com.imece.dto.CategoryResponse;
import com.imece.entity.Category;
import com.imece.exception.ApiException;
import com.imece.repository.CategoryRepository;
import com.imece.repository.ProjectRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProjectRepository projectRepository;

    public CategoryService(CategoryRepository categoryRepository, ProjectRepository projectRepository) {
        this.categoryRepository = categoryRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAll() {
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        // Trimmed before the check, so " Çevre " cannot slip past as a different name.
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu kategori zaten mevcut");
        }
        try {
            // Flushed right away so a unique-index violation surfaces here, not at commit.
            return CategoryResponse.from(categoryRepository.saveAndFlush(new Category(name)));
        } catch (DataIntegrityViolationException e) {
            throw duplicateName();
        }
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Kategori bulunamadı"));
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu kategori zaten mevcut");
        }
        // No save() needed: the entity is managed inside this transaction. Projects follow
        // automatically, they reference the id. The flush makes the database check the
        // unique index now, because the pre-check above can miss names that differ only in
        // Turkish i/İ casing, and two admins can also rename at the same moment.
        category.setName(name);
        try {
            categoryRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw duplicateName();
        }
        return CategoryResponse.from(category);
    }

    @Transactional
    public void delete(Long id) {
        if (!categoryRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Kategori bulunamadı");
        }
        // Checked up front: the foreign key would also block it, but as a 500 with no
        // explanation for the admin.
        if (projectRepository.existsByCategoryId(id)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Bu kategori projelerde kullanıldığı için silinemez");
        }
        categoryRepository.deleteById(id);
    }

    private ApiException duplicateName() {
        return new ApiException(HttpStatus.CONFLICT, "Bu kategori zaten mevcut");
    }
}

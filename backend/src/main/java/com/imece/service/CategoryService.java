package com.imece.service;

import com.imece.dto.CategoryRequest;
import com.imece.dto.CategoryResponse;
import com.imece.entity.Category;
import com.imece.exception.ApiException;
import com.imece.repository.CategoryRepository;
import com.imece.repository.ProjectRepository;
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
        return CategoryResponse.from(categoryRepository.save(new Category(name)));
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Kategori bulunamadı"));
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu kategori zaten mevcut");
        }
        // No save() needed: the entity is managed inside this transaction, so Hibernate
        // writes the change on commit. Projects follow automatically, they reference the id.
        category.setName(name);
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
}

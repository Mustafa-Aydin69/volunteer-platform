package com.imece.service;

import com.imece.dto.CategoryRequest;
import com.imece.dto.CategoryResponse;
import com.imece.entity.Category;
import com.imece.exception.ApiException;
import com.imece.repository.CategoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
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
}

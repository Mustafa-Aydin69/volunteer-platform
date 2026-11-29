package com.imece.controller;

import com.imece.dto.CategoryResponse;
import com.imece.service.CategoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Public read side only. Changes go through /api/admin/categories, so the URL prefix
// rule in SecurityConfig keeps them admin-only without extra checks here.
@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryResponse> list() {
        return categoryService.getAll();
    }
}

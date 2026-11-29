package com.imece.repository;

import com.imece.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    // Sorted by the database, so the order follows the column collation (MySQL's default
    // utf8mb4 collation keeps "Çevre" next to "C", which Java's String order would not).
    List<Category> findAllByOrderByNameAsc();

    // Case-insensitive so "çevre" is caught as a duplicate of "Çevre" with a clear 409,
    // instead of depending on how the column collation treats the unique index.
    boolean existsByNameIgnoreCase(String name);

    // Rename check: the category being edited is excluded, so fixing "afet" to "Afet"
    // is not reported as a conflict with itself.
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}

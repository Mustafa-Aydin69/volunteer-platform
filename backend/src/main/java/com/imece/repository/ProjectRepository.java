package com.imece.repository;

import com.imece.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    // Guards category deletion. Counts every project, including drafts and cancelled ones,
    // because each of them still holds a foreign key to the category.
    boolean existsByCategoryId(Long categoryId);
}

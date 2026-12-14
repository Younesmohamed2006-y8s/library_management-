package com.librarymanagement.repository;

import com.librarymanagement.entity.Member;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MemberRepository extends JpaRepository<Member, Long> {

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    /**
     * Paginated member search by name, email or phone (case-insensitive).
     */
    @Query("""
            SELECT m FROM Member m
            WHERE (:search IS NULL
                   OR LOWER(m.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(m.email) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(m.phone) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY m.fullName ASC
            """)
    Page<Member> search(@Param("search") String search, Pageable pageable);
}

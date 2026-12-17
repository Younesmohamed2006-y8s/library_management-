package com.library.management.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.library.management.entity.Member;

public interface MemberRepository extends JpaRepository<Member, Long> {

    boolean existsByEmailIgnoreCase(String email);

    @Query("select m from Member m where "
            + "lower(m.name) like lower(concat('%', :q, '%')) "
            + "or lower(m.email) like lower(concat('%', :q, '%')) "
            + "or lower(coalesce(m.phone, '')) like lower(concat('%', :q, '%')) "
            + "order by m.id")
    List<Member> search(@Param("q") String q);
}

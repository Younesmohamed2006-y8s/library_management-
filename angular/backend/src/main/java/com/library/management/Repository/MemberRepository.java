package com.library.management.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.library.management.model.Member;

public interface MemberRepository extends JpaRepository<Member, Integer> {

    Optional<Member> findByEmailIgnoreCase(String email);

    List<Member> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneContainingIgnoreCase(
            String name, String email, String phone);
}

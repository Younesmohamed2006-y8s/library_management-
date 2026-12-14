package com.librarymanagement.mapper;

import com.librarymanagement.dto.request.MemberRequest;
import com.librarymanagement.dto.response.MemberResponse;
import com.librarymanagement.entity.Member;

/**
 * Converts between {@link Member} entities and member DTOs.
 */
public final class MemberMapper {

    private MemberMapper() {
    }

    public static MemberResponse toResponse(Member member) {
        return new MemberResponse(
                member.getId(),
                member.getFullName(),
                member.getEmail(),
                member.getPhone(),
                member.getAddress(),
                member.getCreatedAt()
        );
    }

    public static void apply(MemberRequest request, Member member) {
        member.setFullName(request.fullName());
        member.setEmail(request.email());
        member.setPhone(request.phone());
        member.setAddress(request.address());
    }

    public static Member toEntity(MemberRequest request) {
        return new Member(
                request.fullName(),
                request.email(),
                request.phone(),
                request.address()
        );
    }
}

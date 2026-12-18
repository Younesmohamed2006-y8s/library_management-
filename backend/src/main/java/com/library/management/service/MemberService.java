package com.library.management.service;

import java.util.List;

import com.library.management.model.Member;

public interface MemberService {

    List<Member> getAllMembers(String keyword);

    Member getMemberById(int id);

    Member createMember(Member member);

    Member updateMember(int id, Member member);

    void deleteMember(int id);
}

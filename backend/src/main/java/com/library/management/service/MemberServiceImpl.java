package com.library.management.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.library.management.Repository.LoanRepository;
import com.library.management.Repository.MemberRepository;
import com.library.management.model.Member;

@Service
@Transactional
public class MemberServiceImpl implements MemberService {

    private final MemberRepository memberRepository;
    private final LoanRepository loanRepository;

    public MemberServiceImpl(MemberRepository memberRepository, LoanRepository loanRepository) {
        this.memberRepository = memberRepository;
        this.loanRepository = loanRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Member> getAllMembers(String keyword) {
        if (!StringUtils.hasText(keyword)) {
            return memberRepository.findAll();
        }
        String value = keyword.trim();
        return memberRepository
                .findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneContainingIgnoreCase(
                        value, value, value);
    }

    @Override
    @Transactional(readOnly = true)
    public Member getMemberById(int id) {
        return memberRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found with id: " + id));
    }

    @Override
    public Member createMember(Member input) {
        Member member = new Member();
        apply(member, input);
        checkEmail(0, member.getEmail());
        return memberRepository.save(member);
    }

    @Override
    public Member updateMember(int id, Member input) {
        Member member = getMemberById(id);
        // Check the unique email before changing the managed entity so the
        // duplicate check is not skipped by an early Hibernate flush.
        checkEmail(id, normalizeEmail(input.getEmail()));
        apply(member, input);
        return memberRepository.save(member);
    }

    @Override
    public void deleteMember(int id) {
        Member member = getMemberById(id);
        if (loanRepository.countByMemberIdAndReturnDateIsNull(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete member \"" + member.getName() + "\" because they have active loans");
        }
        loanRepository.deleteAll(loanRepository.findByMemberId(id));
        memberRepository.delete(member);
    }

    private void apply(Member target, Member input) {
        target.setName(input.getName() == null ? null : input.getName().trim());
        target.setEmail(normalizeEmail(input.getEmail()));
        target.setPhone(StringUtils.hasText(input.getPhone()) ? input.getPhone().trim() : null);
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }

    private void checkEmail(int currentId, String email) {
        memberRepository.findByEmailIgnoreCase(email).ifPresent(existing -> {
            if (existing.getId() != currentId) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists: " + email);
            }
        });
    }
}

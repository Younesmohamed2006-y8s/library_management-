package com.librarymanagement.service;

import com.librarymanagement.dto.request.MemberRequest;
import com.librarymanagement.dto.response.MemberResponse;
import com.librarymanagement.dto.response.PageResponse;
import com.librarymanagement.entity.Member;
import com.librarymanagement.exception.ConflictException;
import com.librarymanagement.exception.NotFoundException;
import com.librarymanagement.mapper.MemberMapper;
import com.librarymanagement.repository.BorrowingRepository;
import com.librarymanagement.repository.MemberRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Member directory business rules:
 *
 * <ul>
 *   <li>email must be unique</li>
 *   <li>a member with active borrowings cannot be deleted</li>
 * </ul>
 */
@Service
public class MemberService {

    private final MemberRepository memberRepository;
    private final BorrowingRepository borrowingRepository;

    public MemberService(MemberRepository memberRepository, BorrowingRepository borrowingRepository) {
        this.memberRepository = memberRepository;
        this.borrowingRepository = borrowingRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<MemberResponse> getAll(String search, int page, int size) {
        Page<Member> result = memberRepository.search(
                BookService.blankToNull(search),
                PageRequest.of(BookService.validatePage(page), BookService.validateSize(size))
        );
        return PageResponse.from(result, result.getContent().stream()
                .map(MemberMapper::toResponse)
                .toList());
    }

    @Transactional(readOnly = true)
    public MemberResponse getById(Long id) {
        return MemberMapper.toResponse(findMember(id));
    }

    @Transactional
    public MemberResponse create(MemberRequest request) {
        if (memberRepository.existsByEmail(request.email())) {
            throw new ConflictException("Email already exists");
        }
        Member saved = memberRepository.save(MemberMapper.toEntity(request));
        return MemberMapper.toResponse(saved);
    }

    @Transactional
    public MemberResponse update(Long id, MemberRequest request) {
        Member member = findMember(id);

        if (memberRepository.existsByEmailAndIdNot(request.email(), id)) {
            throw new ConflictException("Email already exists");
        }

        MemberMapper.apply(request, member);
        return MemberMapper.toResponse(memberRepository.save(member));
    }

    @Transactional
    public void delete(Long id) {
        Member member = findMember(id);
        if (borrowingRepository.existsByMemberIdAndReturnDateIsNull(id)) {
            throw new ConflictException(
                    "Cannot delete member '" + member.getFullName()
                            + "' because they have active borrowings");
        }
        // Only returned history may remain (active ones are blocked above).
        // borrowings.member_id is FK RESTRICT, so those records are removed
        // in this same transaction together with the member.
        borrowingRepository.deleteByMemberId(id);
        memberRepository.delete(member);
    }

    private Member findMember(Long id) {
        return memberRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Member", id));
    }
}

package com.librarymanagement.service;

import com.librarymanagement.dto.request.MemberRequest;
import com.librarymanagement.dto.response.MemberResponse;
import com.librarymanagement.entity.Member;
import com.librarymanagement.exception.ConflictException;
import com.librarymanagement.repository.BorrowingRepository;
import com.librarymanagement.repository.MemberRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Member business rules: creation, duplicate email and deletion guards.
 */
@ExtendWith(MockitoExtension.class)
class MemberServiceTest {

    @Mock
    private MemberRepository memberRepository;

    @Mock
    private BorrowingRepository borrowingRepository;

    @InjectMocks
    private MemberService memberService;

    private MemberRequest request() {
        return new MemberRequest("Ahmed Mohamed", "ahmed@example.com", "01012345678", "Assiut, Egypt");
    }

    @Test
    void createMember_savesNewMember() {
        when(memberRepository.existsByEmail("ahmed@example.com")).thenReturn(false);
        when(memberRepository.save(any(Member.class))).thenAnswer(invocation -> invocation.getArgument(0));

        MemberResponse response = memberService.create(request());

        assertThat(response.fullName()).isEqualTo("Ahmed Mohamed");
        assertThat(response.email()).isEqualTo("ahmed@example.com");
        assertThat(response.phone()).isEqualTo("01012345678");
        verify(memberRepository).save(any(Member.class));
    }

    @Test
    void createMember_rejectsDuplicateEmail() {
        when(memberRepository.existsByEmail("ahmed@example.com")).thenReturn(true);

        assertThatThrownBy(() -> memberService.create(request()))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Email already exists");

        verify(memberRepository, never()).save(any());
    }

    @Test
    void deleteMember_withActiveBorrowings_isRejected() {
        Member member = new Member("Ahmed Mohamed", "ahmed@example.com", null, null);
        when(memberRepository.findById(1L)).thenReturn(Optional.of(member));
        when(borrowingRepository.existsByMemberIdAndReturnDateIsNull(1L)).thenReturn(true);

        assertThatThrownBy(() -> memberService.delete(1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("active borrowings");

        verify(memberRepository, never()).delete(any());
    }

    @Test
    void deleteMember_withReturnedHistory_removesHistoryAndMember() {
        Member member = new Member("Ahmed Mohamed", "ahmed@example.com", null, null);
        when(memberRepository.findById(1L)).thenReturn(Optional.of(member));
        when(borrowingRepository.existsByMemberIdAndReturnDateIsNull(1L)).thenReturn(false);

        memberService.delete(1L);

        verify(borrowingRepository).deleteByMemberId(1L);
        verify(memberRepository).delete(member);
    }

    @Test
    void deleteMember_withoutActiveBorrowings_removesMember() {
        Member member = new Member("Ahmed Mohamed", "ahmed@example.com", null, null);
        when(memberRepository.findById(1L)).thenReturn(Optional.of(member));
        when(borrowingRepository.existsByMemberIdAndReturnDateIsNull(1L)).thenReturn(false);

        memberService.delete(1L);

        verify(memberRepository).delete(member);
    }
}

package com.library.management.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.library.management.entity.Member;
import com.library.management.repository.LoanRepository;
import com.library.management.repository.MemberRepository;
import com.library.management.web.ApiException;

@Service
@Transactional
public class MemberService {

    private final MemberRepository members;
    private final LoanRepository loans;

    public MemberService(MemberRepository members, LoanRepository loans) {
        this.members = members;
        this.loans = loans;
    }

    @Transactional(readOnly = true)
    public List<Member> list(String q) {
        if (!StringUtils.hasText(q)) {
            return members.findAll();
        }
        return members.search(q.trim());
    }

    @Transactional(readOnly = true)
    public Member get(Long id) {
        return members.findById(id)
                .orElseThrow(() -> ApiException.notFound("لا يوجد عضو بالمعرّف " + id));
    }

    public Member create(Member input) {
        Member member = new Member();
        apply(member, input);
        checkEmail(null, member.getEmail());
        return members.save(member);
    }

    public Member update(Long id, Member input) {
        Member member = get(id);
        apply(member, input);
        checkEmail(id, member.getEmail());
        return members.save(member);
    }

    public void delete(Long id) {
        Member member = get(id);
        if (loans.countByMemberIdAndReturnDateIsNull(id) > 0) {
            throw ApiException.conflict("لا يمكن حذف عضو عليه كتب معارة حالياً: " + member.getName()
                    + " — استرجع الكتب الأول");
        }
        loans.deleteAll(loans.findByMemberId(id));
        members.delete(member);
    }

    private void apply(Member target, Member input) {
        target.setName(input.getName() == null ? null : input.getName().trim());
        target.setEmail(input.getEmail() == null ? null : input.getEmail().trim().toLowerCase());
        target.setPhone(StringUtils.hasText(input.getPhone()) ? input.getPhone().trim() : null);
    }

    private void checkEmail(Long currentId, String email) {
        members.findAll().stream()
                .filter(m -> m.getEmail() != null && m.getEmail().equalsIgnoreCase(email))
                .filter(m -> currentId == null || !m.getId().equals(currentId))
                .findFirst()
                .ifPresent(m -> {
                    throw ApiException.conflict("البريد الإلكتروني مستخدم لعضو آخر: " + email);
                });
    }
}

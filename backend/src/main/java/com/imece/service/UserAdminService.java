package com.imece.service;

import com.imece.dto.AdminUserResponse;
import com.imece.dto.UserEnabledRequest;
import com.imece.entity.Organization;
import com.imece.entity.User;
import com.imece.entity.enums.Role;
import com.imece.exception.ApiException;
import com.imece.repository.OrganizationRepository;
import com.imece.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// Account management for the admin panel. Users are never deleted, only deactivated, so their
// applications, hours and certificates stay intact.
@Service
public class UserAdminService {

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;

    public UserAdminService(UserRepository userRepository, OrganizationRepository organizationRepository) {
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
    }

    // Two queries whatever the list size. User has no link to its organization (the
    // organization holds the user), so the organizations are fetched for all listed users at
    // once and matched in memory by user id.
    @Transactional(readOnly = true)
    public List<AdminUserResponse> getAll(Role role) {
        List<User> users = role == null
                ? userRepository.findAllByOrderByCreatedAtDescIdDesc()
                : userRepository.findAllByRoleOrderByCreatedAtDescIdDesc(role);
        Map<Long, Organization> organizations = organizationRepository
                .findAllByUserIdIn(users.stream().map(User::getId).toList()).stream()
                .collect(Collectors.toMap(organization -> organization.getUser().getId(), Function.identity()));
        return users.stream()
                .map(user -> AdminUserResponse.from(user, organizations.get(user.getId())))
                .toList();
    }

    // Deactivation takes effect on the user's next request: the JWT filter reloads the user
    // every time and drops disabled accounts. Admin accounts are off limits, which also stops
    // the only admin from locking everyone out by disabling themself.
    @Transactional
    public AdminUserResponse setEnabled(Long userId, UserEnabledRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Kullanıcı bulunamadı"));
        if (user.getRole() == Role.ADMIN) {
            throw new ApiException(HttpStatus.CONFLICT, "Yönetici hesabı pasife alınamaz");
        }
        user.setEnabled(request.enabled());
        return AdminUserResponse.from(user, organizationRepository.findByUserId(user.getId()).orElse(null));
    }
}

package com.knust.examplatform.service;

import com.knust.examplatform.exception.BadRequestException;
import com.knust.examplatform.exception.ResourceNotFoundException;
import com.knust.examplatform.model.User;
import com.knust.examplatform.repository.UserRepository;
import com.opencsv.CSVReader;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public Page<User> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable);
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    public User updateUser(Long id, Map<String, Object> updates) {
        User user = getUserById(id);
        if (updates.containsKey("fullName")) user.setFullName((String) updates.get("fullName"));
        if (updates.containsKey("email")) user.setEmail((String) updates.get("email"));
        if (updates.containsKey("studentId")) user.setStudentId((String) updates.get("studentId"));
        return userRepository.save(user);
    }

    public void deleteUser(Long id) {
        User user = getUserById(id);
        userRepository.delete(user);
    }

    public List<User> bulkImportFromCsv(MultipartFile file) {
        List<User> imported = new ArrayList<>();
        try (CSVReader reader = new CSVReader(new InputStreamReader(file.getInputStream()))) {
            String[] header = reader.readNext(); // skip header row
            String[] line;
            while ((line = reader.readNext()) != null) {
                if (line.length < 4) continue;
                String fullName = line[0].trim();
                String studentId = line[1].trim();
                String email = line[2].trim();
                String password = line[3].trim();

                if (userRepository.existsByEmail(email)) continue;
                if (!studentId.isBlank() && userRepository.existsByStudentId(studentId)) continue;

                User user = User.builder()
                        .fullName(fullName)
                        .studentId(studentId.isBlank() ? null : studentId)
                        .email(email)
                        .passwordHash(passwordEncoder.encode(password))
                        .role(User.Role.STUDENT)
                        .build();
                imported.add(userRepository.save(user));
            }
        } catch (Exception e) {
            throw new BadRequestException("Failed to parse CSV: " + e.getMessage());
        }
        return imported;
    }

    public long countStudents() {
        return userRepository.countByRole(User.Role.STUDENT);
    }
}

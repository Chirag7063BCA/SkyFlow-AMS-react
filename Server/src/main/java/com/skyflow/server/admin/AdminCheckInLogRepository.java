package com.skyflow.server.admin;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdminCheckInLogRepository extends JpaRepository<AdminCheckInLog, Long> {
    List<AdminCheckInLog> findTop30ByOrderByIdDesc();
}

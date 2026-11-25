package com.queryflow.controller;

import com.queryflow.dto.TicketDTOs.AttachmentResponse;
import com.queryflow.entity.Attachment;
import com.queryflow.entity.Ticket;
import com.queryflow.entity.User;
import com.queryflow.service.AuthService;
import com.queryflow.service.FileStorageService;
import com.queryflow.service.TicketService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/attachments")
public class AttachmentController {
    private final FileStorageService fileStorageService;
    private final TicketService ticketService;
    private final AuthService authService;

    public AttachmentController(
            FileStorageService fileStorageService,
            TicketService ticketService,
            AuthService authService
    ) {
        this.fileStorageService = fileStorageService;
        this.ticketService = ticketService;
        this.authService = authService;
    }

    @PostMapping("/ticket/{ticketId}")
    public AttachmentResponse uploadFile(
            @PathVariable Long ticketId,
            @RequestParam("file") MultipartFile file,
            Authentication auth
    ) {
        User user = authService.getCurrentUser(auth.getName());
        Ticket ticket = ticketService.findTicketOrThrow(ticketId);
        ticketService.enforceReadAccess(ticket, user);

        Attachment saved = fileStorageService.storeFile(file, ticket, user);
        return new AttachmentResponse(
                saved.getId(),
                saved.getOriginalFilename(),
                saved.getContentType(),
                saved.getFileSize(),
                "/api/attachments/download/" + saved.getStoredFilename(),
                saved.getCreatedAt()
        );
    }

    @GetMapping("/download/{storedFilename:.+}")
    public ResponseEntity<Resource> downloadFile(@PathVariable String storedFilename) {
        Resource resource = fileStorageService.loadAsResource(storedFilename);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }
}

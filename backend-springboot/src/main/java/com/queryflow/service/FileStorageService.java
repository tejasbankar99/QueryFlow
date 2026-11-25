package com.queryflow.service;

import com.queryflow.entity.Attachment;
import com.queryflow.entity.Ticket;
import com.queryflow.entity.User;
import com.queryflow.repository.AttachmentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.UUID;

@Service
public class FileStorageService {
    private final Path uploadRoot;
    private final AttachmentRepository attachmentRepository;

    public FileStorageService(
            @Value("${app.upload.dir}") String uploadDir,
            AttachmentRepository attachmentRepository
    ) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.attachmentRepository = attachmentRepository;
        try {
            Files.createDirectories(this.uploadRoot);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize upload directory", e);
        }
    }

    public Attachment storeFile(MultipartFile file, Ticket ticket, User uploader) {
        String originalName = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "file");
        String storedName = UUID.randomUUID() + "_" + originalName;
        try {
            Path target = this.uploadRoot.resolve(storedName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            Attachment attachment = new Attachment();
            attachment.setTicket(ticket);
            attachment.setUploadedBy(uploader);
            attachment.setOriginalFilename(originalName);
            attachment.setStoredFilename(storedName);
            attachment.setContentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
            attachment.setFileSize(file.getSize());
            return attachmentRepository.save(attachment);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file " + originalName, e);
        }
    }

    public Resource loadAsResource(String storedFilename) {
        try {
            Path file = uploadRoot.resolve(storedFilename).normalize();
            Resource resource = new UrlResource(file.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            }
            throw new IllegalArgumentException("File not found: " + storedFilename);
        } catch (MalformedURLException e) {
            throw new IllegalArgumentException("Invalid file path: " + storedFilename, e);
        }
    }
}

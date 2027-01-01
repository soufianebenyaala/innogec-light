package com.innogec.light.document;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

import com.innogec.light.config.BusinessException;
import com.innogec.light.config.Text;
import org.springframework.web.multipart.MultipartFile;

/** Fichier reçu et contrôlé : extension, taille et premiers octets. Le type annoncé par le navigateur n'est pas cru. */
public record Upload(String name, String mime, byte[] content, boolean isSample) {

	private static final int MAX_NAME = 255;
	private static final int MAX_LOGO = 2 * 1024 * 1024;

	private enum Format {
		PDF("application/pdf", List.of("pdf"), 0x25, 0x50, 0x44, 0x46),
		JPG("image/jpeg", List.of("jpg", "jpeg"), 0xff, 0xd8, 0xff),
		PNG("image/png", List.of("png"), 0x89, 0x50, 0x4e, 0x47);

		private final String mime;
		private final List<String> extensions;
		private final byte[] signature;

		Format(String mime, List<String> extensions, int... signature) {
			this.mime = mime;
			this.extensions = extensions;
			this.signature = new byte[signature.length];
			for (int index = 0; index < signature.length; index++) {
				this.signature[index] = (byte) signature[index];
			}
		}

		boolean matches(byte[] content) {
			return content.length >= signature.length && Arrays.equals(signature, 0, signature.length, content, 0, signature.length);
		}
	}

	public static Upload document(MultipartFile file) {
		return check(file, List.of(Format.PDF, Format.JPG, Format.PNG), "PDF, JPG, JPEG ou PNG");
	}

	/** Le logo est facultatif : null si aucun fichier n'est joint. */
	public static Upload logo(MultipartFile file) {
		if (file == null) {
			return null;
		}
		if (file.getSize() > MAX_LOGO) {
			throw BusinessException.invalid("Ce logo est trop lourd. Choisissez une image de 2 Mo maximum.");
		}
		return check(file, List.of(Format.JPG, Format.PNG), "JPG, JPEG ou PNG");
	}

	/** Document fictif, réservé aux données de démonstration. */
	public static Upload sample(String name) {
		return new Upload(name, Format.PDF.mime, new byte[0], true);
	}

	private static Upload check(MultipartFile file, List<Format> formats, String formatNames) {
		String name = cleanName(file.getOriginalFilename());
		String extension = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
		Format format = formats.stream().filter(candidate -> candidate.extensions.contains(extension)).findFirst()
			.orElseThrow(() -> BusinessException.invalid("Ce format n’est pas accepté. Choisissez un fichier " + formatNames + "."));
		byte[] content = read(file);
		if (content.length == 0) {
			throw BusinessException.invalid("Ce fichier est vide. Choisissez un autre fichier.");
		}
		if (!format.matches(content)) {
			throw BusinessException.invalid("Ce fichier est endommagé ou n’est pas un vrai " + format + ". Choisissez un autre fichier.");
		}
		return new Upload(name, format.mime, content, false);
	}

	/** Garde le nom seul, sans chemin ni caractère de contrôle, et préserve la fin (l'extension) s'il est trop long. */
	private static String cleanName(String original) {
		String name = Text.clean(original).replaceAll("\\p{Cntrl}", "");
		name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
		return name.length() > MAX_NAME ? name.substring(name.length() - MAX_NAME) : name;
	}

	private static byte[] read(MultipartFile file) {
		try {
			return file.getBytes();
		} catch (IOException exception) {
			throw new UncheckedIOException(exception);
		}
	}
}

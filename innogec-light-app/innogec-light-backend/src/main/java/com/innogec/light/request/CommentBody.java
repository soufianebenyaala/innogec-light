package com.innogec.light.request;

import com.innogec.light.config.Text;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

record CommentBody(@NotBlank(message = "Écrivez votre commentaire avant de l’ajouter.") @Size(max = 4000) String text) {

	CommentBody {
		text = Text.clean(text);
	}
}

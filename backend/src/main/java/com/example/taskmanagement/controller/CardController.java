package com.example.taskmanagement.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.taskmanagement.dto.CardCreateRequest;
import com.example.taskmanagement.dto.CardResponse;
import com.example.taskmanagement.dto.ColumnResponse;
import com.example.taskmanagement.service.CardService;

import jakarta.validation.Valid;

/** カード・列の API(取得と、カードの登録)。URL と処理を結びつける窓口。 */
@RestController
@RequestMapping("/api")
public class CardController {

	private final CardService cardService;

	public CardController(CardService cardService) {
		this.cardService = cardService;
	}

	@GetMapping("/columns")
	public List<ColumnResponse> getColumns() {
		return cardService.findColumns();
	}

	@GetMapping("/cards")
	public List<CardResponse> getCards(@RequestParam(required = false) Long columnId) {
		return cardService.findCards(columnId);
	}

	@GetMapping("/cards/{id}")
	public CardResponse getCard(@PathVariable Long id) {
		return cardService.findCard(id);
	}

	/**
	 * カードを新しく登録する。@RequestBody: 送られてきた JSON を CardCreateRequest に変換する。
	 * @Valid: 変換したあと、入力チェック(タイトル必須など)を行う。違反なら 400 を返し、この中には入らない。
	 * 成功したら 201 Created を返し、Location に、作ったカードの URL を入れる。
	 */
	@PostMapping("/cards")
	public ResponseEntity<CardResponse> createCard(@Valid @RequestBody CardCreateRequest request) {
		CardResponse created = cardService.create(request);
		return ResponseEntity.created(URI.create("/api/cards/" + created.id())).body(created);
	}
}

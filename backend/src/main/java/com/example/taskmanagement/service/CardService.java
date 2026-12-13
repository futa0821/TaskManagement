package com.example.taskmanagement.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.taskmanagement.dto.CardCreateRequest;
import com.example.taskmanagement.dto.CardResponse;
import com.example.taskmanagement.dto.ColumnResponse;
import com.example.taskmanagement.entity.BoardColumn;
import com.example.taskmanagement.entity.Card;
import com.example.taskmanagement.exception.CardNotFoundException;
import com.example.taskmanagement.repository.BoardColumnRepository;
import com.example.taskmanagement.repository.CardRepository;

/**
 * カード・列の処理(読み取りと登録)をまとめる層。Controller と Repository の間に入る。
 * Entity から DTO への詰め替えは、セッションが開いている(@Transactional の)この中で行う。
 */
@Service
@Transactional(readOnly = true)
public class CardService {

	private final CardRepository cardRepository;
	private final BoardColumnRepository columnRepository;

	public CardService(CardRepository cardRepository, BoardColumnRepository columnRepository) {
		this.cardRepository = cardRepository;
		this.columnRepository = columnRepository;
	}

	public List<ColumnResponse> findColumns() {
		return columnRepository.findAll(Sort.by("displayOrder")).stream()
				.map(ColumnResponse::from)
				.toList();
	}

	/** columnId が null なら全件、指定があればその列のカードだけ返す。 */
	public List<CardResponse> findCards(Long columnId) {
		var cards = (columnId == null)
				? cardRepository.findAllInBoardOrder()
				: cardRepository.findByColumnIdInOrder(columnId);
		return cards.stream().map(CardResponse::from).toList();
	}

	public CardResponse findCard(Long id) {
		return cardRepository.findById(id)
				.map(CardResponse::from)
				.orElseThrow(() -> new CardNotFoundException(id));
	}

	/**
	 * カードを新しく登録する。入る場所は「未着手(表示順が先頭の列)の一番上」(データ設計書 5.2)。
	 * クラス全体は読み取り専用なので、書き込みをするこのメソッドだけ、通常の @Transactional にする。
	 */
	@Transactional
	public CardResponse create(CardCreateRequest request) {
		BoardColumn todo = columnRepository.findAll(Sort.by("displayOrder")).stream()
				.findFirst()
				.orElseThrow(() -> new IllegalStateException("列が1件もありません"));

		// 並びは position の小さい順なので、いまの最小値より小さい値にすれば一番上に入る。列が空なら 1。
		var cardsInColumn = cardRepository.findByColumnIdInOrder(todo.getId());
		int position = cardsInColumn.isEmpty() ? 1 : cardsInColumn.get(0).getPosition() - 1;

		String priority = (request.priority() == null) ? "中" : request.priority();
		Card card = new Card(todo, request.title(), request.description(), priority,
				request.dueDate(), position);
		return CardResponse.from(cardRepository.save(card));
	}
}

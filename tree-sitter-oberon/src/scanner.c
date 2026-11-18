// External scanner of the Oberon-07 grammar.
//
// It reads two kinds of symbols that the generated lexer cannot read:
//
// - Comments `(* ... *)`. They can be nested. A comment without an end
//   takes the rest of the file (as in o7c).
// - Numbers. A number before `..` is an integer (`1..5`), not the real
//   number `1.`. The rules are those of `Lexer::number` in o7c:
//     integer = digit {hexDigit} ["H"]
//     char    = digit {hexDigit} "X"
//     real    = digit {hexDigit} "R"
//             | digit {digit} "." {digit} [("E" | "D") ["+" | "-"] {digit}]
//
// The scanner has no state. It uses no function of the C library.

#include "tree_sitter/parser.h"

#include <stdbool.h>

enum TokenType {
  COMMENT,
  INTEGER,
  REAL,
  CHAR,
};

void *tree_sitter_oberon_external_scanner_create(void) { return NULL; }

void tree_sitter_oberon_external_scanner_destroy(void *payload) { (void)payload; }

unsigned tree_sitter_oberon_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_oberon_external_scanner_deserialize(void *payload, const char *buffer,
                                                     unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

static bool is_digit(int32_t c) { return c >= '0' && c <= '9'; }

static bool is_hex_digit(int32_t c) { return is_digit(c) || (c >= 'A' && c <= 'F'); }

static bool scan_comment(TSLexer *lexer) {
  // "(" is consumed; the lookahead is "*".
  lexer->advance(lexer, false);
  unsigned depth = 1;
  while (!lexer->eof(lexer)) {
    int32_t c = lexer->lookahead;
    lexer->advance(lexer, false);
    if (c == '(' && lexer->lookahead == '*') {
      lexer->advance(lexer, false);
      depth++;
    } else if (c == '*' && lexer->lookahead == ')') {
      lexer->advance(lexer, false);
      depth--;
      if (depth == 0) {
        break;
      }
    }
  }
  lexer->mark_end(lexer);
  lexer->result_symbol = COMMENT;
  return true;
}

static bool scan_number(TSLexer *lexer) {
  while (is_hex_digit(lexer->lookahead)) {
    lexer->advance(lexer, false);
  }
  switch (lexer->lookahead) {
  case 'H':
    lexer->advance(lexer, false);
    lexer->result_symbol = INTEGER;
    break;
  case 'X':
    lexer->advance(lexer, false);
    lexer->result_symbol = CHAR;
    break;
  case 'R':
    lexer->advance(lexer, false);
    lexer->result_symbol = REAL;
    break;
  case '.':
    // The integer ends before the ".", if a second "." follows.
    lexer->mark_end(lexer);
    lexer->advance(lexer, false);
    if (lexer->lookahead == '.') {
      lexer->result_symbol = INTEGER;
      return true;
    }
    while (is_digit(lexer->lookahead)) {
      lexer->advance(lexer, false);
    }
    if (lexer->lookahead == 'E' || lexer->lookahead == 'D') {
      lexer->advance(lexer, false);
      if (lexer->lookahead == '+' || lexer->lookahead == '-') {
        lexer->advance(lexer, false);
      }
      while (is_digit(lexer->lookahead)) {
        lexer->advance(lexer, false);
      }
    }
    lexer->result_symbol = REAL;
    break;
  default:
    // Also hexadecimal digits without a suffix: o7c reports an error for
    // them, but it reads them as one number.
    lexer->result_symbol = INTEGER;
    break;
  }
  lexer->mark_end(lexer);
  return true;
}

bool tree_sitter_oberon_external_scanner_scan(void *payload, TSLexer *lexer,
                                              const bool *valid_symbols) {
  (void)payload;
  // All bytes up to the space character are white space (as in o7c).
  while (!lexer->eof(lexer) && lexer->lookahead >= 0 && lexer->lookahead <= ' ') {
    lexer->advance(lexer, true);
  }
  if (lexer->eof(lexer)) {
    return false;
  }
  int32_t c = lexer->lookahead;
  if (c == '(' && valid_symbols[COMMENT]) {
    lexer->advance(lexer, false);
    if (lexer->lookahead != '*') {
      return false;
    }
    return scan_comment(lexer);
  }
  if (is_digit(c) && (valid_symbols[INTEGER] || valid_symbols[REAL] || valid_symbols[CHAR])) {
    return scan_number(lexer);
  }
  return false;
}

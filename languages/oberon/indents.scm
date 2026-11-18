; Auto-indentation in the style of Wirth: the declarations and statements of
; a block are indented; BEGIN, ELSIF, ELSE, END and UNTIL align with the line
; that opens the block.
;
; Zed indents the lines after the first line of a range, and aligns the line
; where a range ends with the line where it starts. Two ranges with the same
; start become one range (the longer one). Thus each range below has its own
; start. A range on one line has no effect, so one-line statements
; (`IF a THEN b ELSE c END`) do not change the indentation.

; MODULE ... BEGIN, and MODULE ... END if there is no BEGIN.
(module
  body: (body) @end) @indent

(module
  !body
  "END" @end) @indent

; BEGIN ... END of the module.
(module
  body: (body
    "BEGIN" @start)
  "END" @end) @indent

; The same for a procedure. A RETURN without BEGIN is indented as a
; declaration.
(procedure_declaration
  body: (body) @end) @indent

(procedure_declaration
  !body
  "END" @end) @indent

(procedure_declaration
  body: (body
    "BEGIN" @start)
  "END" @end) @indent

; Each part of IF, WHILE and CASE contains the next part (`alternative`) or
; the END.
(if_statement
  alternative: (_) @end) @indent

(if_statement
  "END" @end) @indent

(elsif_clause
  alternative: (_) @end) @indent

(elsif_clause
  "END" @end) @indent

(else_clause
  "END" @end) @indent

(while_statement
  alternative: (_) @end) @indent

(while_statement
  "END" @end) @indent

(case_statement
  alternative: (_) @end) @indent

(case_statement
  "END" @end) @indent

; A case whose statements continue on the next lines.
(case) @indent

(for_statement
  "END" @end) @indent

(repeat_statement
  "UNTIL" @end) @indent

(record_type
  "END" @end) @indent

; Lists that continue on the next lines.
(import_list) @indent

(const_section) @indent

(type_section) @indent

(var_section) @indent

(_
  "(" ")" @end) @indent

(_
  "[" "]" @end) @indent

(_
  "{" "}" @end) @indent

; The start of CASE, for the rule `decrease_indent_patterns` in config.toml:
; a line that starts with `|` aligns with CASE.
(case_statement) @start.case

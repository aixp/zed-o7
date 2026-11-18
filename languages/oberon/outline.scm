(module
  "MODULE" @context
  name: (identifier) @name) @item

(procedure_declaration
  "PROCEDURE" @context
  name: (identifier) @name
  (formal_parameters)? @context.extra
  result: (type_name)? @context.extra) @item

(const_declaration
  name: (identifier) @name) @item

(type_declaration
  name: (identifier) @name) @item

; A variable or field declaration can declare more than one name. Each name
; is an item of its own.
(var_declaration
  name: (identifier) @name @item)

(field_list
  name: (identifier) @name @item)

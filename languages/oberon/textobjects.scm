(procedure_declaration) @function.around

(procedure_declaration
  body: (body
    (statement_sequence) @function.inside))

(record_type) @class.around

(comment) @comment.around

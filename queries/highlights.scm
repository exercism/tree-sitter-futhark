(comment) @comment

[
  "def" "let" "entry" "in" "type" "type^" "type~" "local" "open" "include"
  "import" "module" "val" "with"
] @keyword

[ "if" "then" "else" "match" "case" ] @keyword.conditional

[ "loop" "for" "while" "do" ] @keyword.repeat

"assert" @keyword

(number) @number
(float) @number.float
(boolean) @boolean
(char) @character
(string) @string
(escape_sequence) @string.escape
(constructor) @constructor

(operator) @operator
[ "->" "\\" "=" ":" ":>" "..<" "..>" "..." ".." ] @operator

(type_name) @type
(type_declaration name: (identifier) @type.definition)
(type_parameter (identifier) @type)
(size_parameter (identifier) @variable.parameter)

(value_declaration name: (identifier) @function)
(binding name: (identifier) @function)
(application function: (identifier) @function.call)
(application function: (qualified_name name: (identifier) @function.call))
(qualified_name module: (identifier) @module)

(module_declaration name: (identifier) @module)
(module_type_declaration name: (identifier) @type.definition)

(value_declaration parameter: (identifier) @variable.parameter)
(lambda parameter: (identifier) @variable.parameter)

(field_access field: (identifier) @property)
(record_field name: (identifier) @property)
(record_type name: (identifier) @property)

(wildcard) @variable.builtin

[ "(" ")" "[" "]" "{" "}" ] @punctuation.bracket
[ "," "|" ] @punctuation.delimiter

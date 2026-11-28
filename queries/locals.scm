; Scopes

(value_declaration) @local.scope
(let_expression) @local.scope
(lambda) @local.scope
(loop_expression) @local.scope
(case) @local.scope
(module_body) @local.scope

; Definitions

(value_declaration name: (identifier) @local.definition.function)
(binding name: (identifier) @local.definition.function)
(binding pattern: (identifier) @local.definition.var)
(value_declaration parameter: (identifier) @local.definition.parameter)
(binding parameter: (identifier) @local.definition.parameter)
(lambda parameter: (identifier) @local.definition.parameter)
(loop_expression pattern: (identifier) @local.definition.var)
(for_upto name: (identifier) @local.definition.var)
(for_in pattern: (identifier) @local.definition.var)
(case pattern: (identifier) @local.definition.var)
(typed_pattern pattern: (identifier) @local.definition.var)
(tuple_pattern (identifier) @local.definition.var)
(parenthesized_pattern (identifier) @local.definition.var)
(record_pattern name: (identifier) @local.definition.var)
(constructor_pattern (identifier) @local.definition.var)
(size_parameter (identifier) @local.definition.var)
(type_declaration name: (identifier) @local.definition.type)

; References

(identifier) @local.reference

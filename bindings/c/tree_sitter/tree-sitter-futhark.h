#ifndef TREE_SITTER_FUTHARK_H_
#define TREE_SITTER_FUTHARK_H_

typedef struct TSLanguage TSLanguage;

#ifdef __cplusplus
extern "C" {
#endif

const TSLanguage *tree_sitter_futhark(void);

#ifdef __cplusplus
}
#endif

#endif // TREE_SITTER_FUTHARK_H_

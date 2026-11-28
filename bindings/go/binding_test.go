package tree_sitter_futhark_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_futhark "github.com/exercism/tree-sitter-futhark/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_futhark.Language())
	if language == nil {
		t.Errorf("Error loading Futhark grammar")
	}
}

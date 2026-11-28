import XCTest
import SwiftTreeSitter
import TreeSitterFuthark

final class TreeSitterFutharkTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_futhark())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading Futhark grammar")
    }
}

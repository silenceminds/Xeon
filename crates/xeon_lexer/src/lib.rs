#[derive(Debug, PartialEq, Clone)]
pub enum Token {
    Import,
    From,
    Export,
    Component,
    Return,
    Let,
    True,
    False,
    Null,
    Identifier(String),
    StringLiteral(String),
    NumberLiteral(f64),
    OpenParen,
    CloseParen,
    OpenBrace,
    CloseBrace,
    OpenBracket,
    CloseBracket,
    AngleOpen,
    AngleClose,
    Slash,
    Minus,
    Colon,
    Assign,
    Arrow,
    Comma,
    Semicolon,
    Eof,
    Illegal(char),
}

/// Couples a token with its exact 1-based line and column in the source file.
#[derive(Debug, Clone)]
pub struct TokenSpan {
    pub token: Token,
    pub line: usize,
    pub col: usize,
}

#[derive(Clone)]
pub struct Lexer<'a> {
    input: std::iter::Peekable<std::str::Chars<'a>>,
    pub line: usize,
    pub col: usize,
}

impl<'a> Lexer<'a> {
    pub fn new(source: &'a str) -> Self {
        Self {
            input: source.chars().peekable(),
            line: 1,
            col: 1,
        }
    }

    fn next_char(&mut self) -> Option<char> {
        let ch = self.input.next();
        if let Some(c) = ch {
            if c == '\n' {
                self.line += 1;
                self.col = 1;
            } else {
                self.col += 1;
            }
        }
        ch
    }

    fn peek_char(&mut self) -> Option<char> {
        self.input.peek().copied()
    }

    fn peek_second_char(&self) -> Option<char> {
        let mut iter = self.input.clone();
        iter.next();
        iter.next()
    }

    pub fn peek_token(&self) -> TokenSpan {
        let mut cloned = self.clone();
        cloned.next_token()
    }

    /// Reads raw characters (preserving whitespace) from the current position until the
    /// matching closing delimiter is found, tracking nested depth. Respects quoted strings
    /// and comments so delimiters inside strings/comments don't throw off depth.
    /// The opening delimiter must have already been consumed.
    pub fn read_raw_balanced(&mut self, open: char, close: char) -> String {
        let mut depth: u32 = 1;
        let mut out = String::new();
        let mut in_quote: Option<char> = None;

        while let Some(c) = self.next_char() {
            if let Some(q) = in_quote {
                out.push(c);
                if c == '\\' {
                    if let Some(esc) = self.next_char() {
                        out.push(esc);
                    }
                } else if c == q {
                    in_quote = None;
                }
                continue;
            }

            if c == '/' {
                if self.peek_char() == Some('/') {
                    out.push(c);
                    while let Some(lc) = self.next_char() {
                        out.push(lc);
                        if lc == '\n' {
                            break;
                        }
                    }
                    continue;
                } else if self.peek_char() == Some('*') {
                    out.push(c);
                    if let Some(star) = self.next_char() {
                        out.push(star);
                    }
                    let mut prev = '\0';
                    while let Some(bc) = self.next_char() {
                        out.push(bc);
                        if prev == '*' && bc == '/' {
                            break;
                        }
                        prev = bc;
                    }
                    continue;
                }
            }

            if c == '"' || c == '\'' || c == '`' {
                in_quote = Some(c);
                out.push(c);
            } else if c == open {
                depth += 1;
                out.push(c);
            } else if c == close {
                depth -= 1;
                if depth == 0 {
                    break;
                }
                out.push(c);
            } else {
                out.push(c);
            }
        }
        out
    }

    /// Reads raw characters (preserving whitespace) from the current position until the
    /// matching closing brace `}` is found, tracking nested brace depth.
    pub fn read_raw_brace_content(&mut self) -> String {
        self.read_raw_balanced('{', '}')
    }

    /// Reads raw characters (preserving whitespace) from the current position until the
    /// matching closing paren `)` is found, tracking nested paren depth.
    pub fn read_raw_paren_content(&mut self) -> String {
        self.read_raw_balanced('(', ')')
    }

    /// Reads raw text inside a UI element until `<` or `{` is encountered (leaving
    /// `<` or `{` unconsumed so the lexer yields it next).
    pub fn read_raw_text_until_delim(&mut self) -> String {
        let mut out = String::new();
        while let Some(&c) = self.input.peek() {
            if c == '<' || c == '{' {
                break;
            }
            out.push(self.next_char().unwrap());
        }
        out
    }

    /// Reads raw characters (preserving whitespace) until the closing tag `</tag>` is
    /// found, consumes it, and returns the inner content. Used for <style> blocks.
    pub fn read_raw_until_close_tag(&mut self, tag: &str) -> String {
        let close = format!("</{}>", tag);
        let mut buf = String::new();
        let mut window: Vec<char> = Vec::with_capacity(close.len());
        loop {
            match self.next_char() {
                None => break,
                Some(c) => {
                    buf.push(c);
                    window.push(c);
                    if window.len() > close.len() {
                        window.remove(0);
                    }
                    if window.len() == close.len()
                        && window.iter().collect::<String>() == close
                    {
                        let len = close.len();
                        buf.truncate(buf.len() - len);
                        break;
                    }
                }
            }
        }
        buf
    }

    /// Skips whitespace and `//` / `/* ... */` comments while preserving line/col.
    fn skip_whitespace_and_comments(&mut self) {
        loop {
            while let Some(&c) = self.input.peek() {
                if c.is_whitespace() {
                    self.next_char();
                } else {
                    break;
                }
            }

            if self.peek_char() == Some('/') {
                match self.peek_second_char() {
                    Some('/') => {
                        self.next_char();
                        self.next_char();
                        while let Some(c) = self.next_char() {
                            if c == '\n' {
                                break;
                            }
                        }
                        continue;
                    }
                    Some('*') => {
                        self.next_char();
                        self.next_char();
                        let mut prev = '\0';
                        while let Some(c) = self.next_char() {
                            if prev == '*' && c == '/' {
                                break;
                            }
                            prev = c;
                        }
                        continue;
                    }
                    _ => {}
                }
            }
            break;
        }
    }

    fn read_identifier(&mut self, first: char) -> String {
        let mut ident = String::from(first);
        while let Some(&c) = self.input.peek() {
            if c.is_alphanumeric() || c == '_' {
                ident.push(self.next_char().unwrap());
            } else {
                break;
            }
        }
        ident
    }

    fn read_number(&mut self, first: char) -> f64 {
        let mut num = String::from(first);
        let mut seen_dot = false;
        while let Some(&c) = self.input.peek() {
            if c.is_ascii_digit() {
                num.push(self.next_char().unwrap());
            } else if c == '.' && !seen_dot {
                if let Some(next_after_dot) = self.peek_second_char() {
                    if next_after_dot.is_ascii_digit() {
                        seen_dot = true;
                        num.push(self.next_char().unwrap());
                    } else {
                        break;
                    }
                } else {
                    break;
                }
            } else {
                break;
            }
        }
        num.parse::<f64>().unwrap_or(0.0)
    }

    fn read_string(&mut self, quote: char) -> String {
        let mut string = String::new();
        while let Some(c) = self.next_char() {
            if c == quote {
                break;
            } else if c == '\\' {
                match self.next_char() {
                    Some('n') => string.push('\n'),
                    Some('t') => string.push('\t'),
                    Some('r') => string.push('\r'),
                    Some('\\') => string.push('\\'),
                    Some('"') => string.push('"'),
                    Some('\'') => string.push('\''),
                    Some(other) => {
                        string.push('\\');
                        string.push(other);
                    }
                    None => break,
                }
            } else {
                string.push(c);
            }
        }
        string
    }

    pub fn next_token(&mut self) -> TokenSpan {
        self.skip_whitespace_and_comments();
        let start_line = self.line;
        let start_col = self.col;

        let ch = match self.next_char() {
            Some(c) => c,
            None => {
                return TokenSpan {
                    token: Token::Eof,
                    line: start_line,
                    col: start_col,
                };
            }
        };

        let token = match ch {
            '(' => Token::OpenParen,
            ')' => Token::CloseParen,
            '{' => Token::OpenBrace,
            '}' => Token::CloseBrace,
            '[' => Token::OpenBracket,
            ']' => Token::CloseBracket,
            '<' => Token::AngleOpen,
            '>' => Token::AngleClose,
            '/' => Token::Slash,
            '-' => Token::Minus,
            ':' => Token::Colon,
            ',' => Token::Comma,
            ';' => Token::Semicolon,
            '=' => {
                if let Some(&'>') = self.input.peek() {
                    self.next_char();
                    Token::Arrow
                } else {
                    Token::Assign
                }
            }
            '"' => Token::StringLiteral(self.read_string('"')),
            '\'' => Token::StringLiteral(self.read_string('\'')),
            _ if ch.is_alphabetic() || ch == '_' => {
                let ident = self.read_identifier(ch);
                match ident.as_str() {
                    "import" => Token::Import,
                    "from" => Token::From,
                    "export" => Token::Export,
                    "component" => Token::Component,
                    "return" => Token::Return,
                    "let" => Token::Let,
                    "true" => Token::True,
                    "false" => Token::False,
                    "null" => Token::Null,
                    _ => Token::Identifier(ident),
                }
            }
            _ if ch.is_ascii_digit() => Token::NumberLiteral(self.read_number(ch)),
            _ => Token::Illegal(ch),
        };

        TokenSpan {
            token,
            line: start_line,
            col: start_col,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lexes_numbers_ints_and_floats() {
        let mut lexer = Lexer::new("0 42 3.14 100.5");
        assert_eq!(lexer.next_token().token, Token::NumberLiteral(0.0));
        assert_eq!(lexer.next_token().token, Token::NumberLiteral(42.0));
        assert_eq!(lexer.next_token().token, Token::NumberLiteral(3.14));
        assert_eq!(lexer.next_token().token, Token::NumberLiteral(100.5));
        assert_eq!(lexer.next_token().token, Token::Eof);
    }

    #[test]
    fn skips_line_and_block_comments_with_coords() {
        let src = "// line comment\n/* block\ncomment */\nexport true false null";
        let mut lexer = Lexer::new(src);
        let t = lexer.next_token();
        assert_eq!(t.token, Token::Export);
        assert_eq!(t.line, 4);
        assert_eq!(t.col, 1);
        assert_eq!(lexer.next_token().token, Token::True);
        assert_eq!(lexer.next_token().token, Token::False);
        assert_eq!(lexer.next_token().token, Token::Null);
    }

    #[test]
    fn lexes_single_and_escaped_strings() {
        let mut lexer = Lexer::new(r#"'hello \'world\'' "line1\nline2\\""#);
        assert_eq!(
            lexer.next_token().token,
            Token::StringLiteral("hello 'world'".to_string())
        );
        assert_eq!(
            lexer.next_token().token,
            Token::StringLiteral("line1\nline2\\".to_string())
        );
    }
}

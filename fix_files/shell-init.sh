#!/bin/bash
# shell-init.sh - Initialize shell environment for Docker containers

# Create aliases for common commands that might be missing in minimal shells
alias ls='command ls'
alias pwd='command pwd'
alias cd='command cd'
alias cat='command cat'
alias grep='command grep'
alias find='command find'
alias mkdir='command mkdir'
alias rm='command rm'
alias cp='command cp'
alias mv='command mv'
alias echo='command echo'

# Print success message
echo "Shell environment initialized successfully"

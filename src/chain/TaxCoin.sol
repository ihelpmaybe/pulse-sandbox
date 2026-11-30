// SPDX-License-Identifier: MIT
pragma solidity 0.5.13;

/// ERC-20 that burns 1% of every transfer. Built so the fee-on-transfer swap is required.
contract TaxCoin {
    string public name = "Tax Coin";
    string public symbol = "TAXX";
    uint8 public decimals = 18;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor(uint256 supply) public {
        totalSupply = supply;
        balanceOf[msg.sender] = supply;
        emit Transfer(address(0), msg.sender, supply);
    }

    function transfer(address to, uint256 value) external returns (bool) {
        _transfer(msg.sender, to, value);
        return true;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        require(allowed >= value, "allow");
        if (allowed != uint256(-1)) {
            allowance[from][msg.sender] = allowed - value;
        }
        _transfer(from, to, value);
        return true;
    }

    function _transfer(address from, address to, uint256 value) internal {
        require(balanceOf[from] >= value, "bal");
        uint256 fee = value / 100;
        uint256 send = value - fee;
        balanceOf[from] = balanceOf[from] - value;
        balanceOf[to] = balanceOf[to] + send;
        totalSupply = totalSupply - fee;
        emit Transfer(from, to, send);
        emit Transfer(from, address(0), fee);
    }
}

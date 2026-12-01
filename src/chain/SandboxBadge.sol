// SPDX-License-Identifier: MIT
pragma solidity 0.5.13;

/// One badge. Mint, hand it to yourself, burn it. Not a liquidity receipt.
contract SandboxBadge {
    string public name = "Sandbox Badge";
    string public symbol = "BADGE";

    mapping(uint256 => address) public ownerOf;
    mapping(address => uint256) public balanceOf;
    uint256 public minted;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);

    function mint() external returns (uint256 id) {
        id = minted;
        minted = minted + 1;
        ownerOf[id] = msg.sender;
        balanceOf[msg.sender] = balanceOf[msg.sender] + 1;
        emit Transfer(address(0), msg.sender, id);
    }

    function transfer(address to, uint256 id) external {
        require(ownerOf[id] == msg.sender, "owner");
        require(to != address(0), "to");
        ownerOf[id] = to;
        balanceOf[msg.sender] = balanceOf[msg.sender] - 1;
        balanceOf[to] = balanceOf[to] + 1;
        emit Transfer(msg.sender, to, id);
    }

    function burn(uint256 id) external {
        require(ownerOf[id] == msg.sender, "owner");
        ownerOf[id] = address(0);
        balanceOf[msg.sender] = balanceOf[msg.sender] - 1;
        emit Transfer(msg.sender, address(0), id);
    }
}

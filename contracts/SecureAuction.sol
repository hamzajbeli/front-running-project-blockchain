// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract SecureAuction {
    mapping(address => bytes32) public commits;

    address public highestBidder;
    uint256 public highestBid;

    // Phase 1: commit
    function commitBid(bytes32 hash) external {
        commits[msg.sender] = hash;
    }

    // Phase 2: reveal
    function revealBid(uint256 amount, bytes32 nonce) external payable {
        require(
            keccak256(abi.encodePacked(amount, nonce)) == commits[msg.sender],
            "Invalid reveal"
        );
        require(msg.value == amount, "Wrong value");
        require(amount > highestBid, "Bid too low");

        if (highestBidder != address(0)) {
            payable(highestBidder).transfer(highestBid);
        }

        highestBid = amount;
        highestBidder = msg.sender;

        // prevent reuse
        commits[msg.sender] = bytes32(0);
    }
}
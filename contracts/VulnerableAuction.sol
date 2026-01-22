// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract VulnerableAuction {
    address public highestBidder;
    uint256 public highestBid;

    function placeBid() external payable {
        require(msg.value > highestBid, "Bid too low");

        if (highestBidder != address(0)) {
            payable(highestBidder).transfer(highestBid);
        }

        highestBid = msg.value;
        highestBidder = msg.sender;
    }
}